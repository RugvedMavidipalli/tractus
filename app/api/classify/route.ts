import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';

const schema = z.object({ concept: z.string().trim().min(1).max(60) });

async function extractConcept(text: string, key: string): Promise<string | null> {
  try {
    const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1', supportsStructuredOutputs: true });
    const { object } = await generateObject({
      model: provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'),
      schema,
      system: 'Identify the single core concept or topic named in the highlighted text, as a short noun phrase (2-4 words), e.g. "coronary artery", "plaque buildup", "ischemia". Respond with just that label — no punctuation, no explanation.',
      prompt: text,
      abortSignal: AbortSignal.timeout(2500),
    });
    return object.concept;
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

  const concept = await extractConcept(candidate, key);
  return Response.json({ concept }, { headers: { 'Cache-Control': 'no-store' } });
}

import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateObject } from 'ai';
import { z } from 'zod';
import { MAX_SOURCE_CHARS, truncateSource } from '../../../lib/syllabus';
import { EXPLAIN_SYSTEM_PROMPT, NOTES_SYSTEM_PROMPT, chunkSource, clampChunkRefs, formatChunksForPrompt } from '../../../lib/notes';

export const maxDuration = 60;

export const notesSchema = z.object({
  heading: z.string(),
  bullets: z.array(z.object({ text: z.string(), chunkRefs: z.array(z.number()) })),
});

export const explainSchema = z.object({ explanation: z.string(), chunkRefs: z.array(z.number()) });

interface RequestBody { text: string; action: 'generate' | 'explain'; heading?: string; bullets?: string[] }

function parseBody(body: unknown): RequestBody | { error: string; status: number } {
  if (!body || typeof body !== 'object') return { error: 'Request body must be valid JSON.', status: 400 };
  const { text, action, heading, bullets } = body as Record<string, unknown>;
  if (typeof text !== 'string' || !text.trim()) return { error: 'text must be a non-empty string.', status: 400 };
  if (action !== undefined && action !== 'generate' && action !== 'explain') return { error: "action must be 'generate' or 'explain'.", status: 400 };
  const resolvedAction = action === 'explain' ? 'explain' : 'generate';
  if (resolvedAction === 'explain' && (typeof heading !== 'string' || !heading.trim())) return { error: 'heading is required for the explain action.', status: 400 };
  const bulletList = Array.isArray(bullets) ? bullets.filter((b): b is string => typeof b === 'string') : undefined;
  return { text, action: resolvedAction, heading: typeof heading === 'string' ? heading : undefined, bullets: bulletList };
}

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = parseBody(body);
  if ('error' in parsed) return Response.json({ error: parsed.error }, { status: parsed.status });

  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'AI_API_KEY is not configured.' }, { status: 503 });

  const { text, truncated } = truncateSource(parsed.text, MAX_SOURCE_CHARS);
  const chunks = chunkSource(text);
  if (chunks.length === 0) return Response.json({ error: 'No content to generate notes from.' }, { status: 400 });
  const chunkText = formatChunksForPrompt(chunks);

  const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1', supportsStructuredOutputs: true });
  const model = provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini');

  if (parsed.action === 'explain') {
    const priorBullets = (parsed.bullets || []).map(b => `- ${b}`).join('\n');
    const prompt = `Section: ${parsed.heading}\n\nExisting notes:\n${priorBullets || '(none)'}\n\nSource chunks:\n${chunkText}`;
    try {
      const { object } = await generateObject({ model, schema: explainSchema, system: EXPLAIN_SYSTEM_PROMPT, prompt });
      return Response.json({ explanation: object.explanation, chunkRefs: clampChunkRefs(object.chunkRefs, chunks.length) }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
      return Response.json({ error: 'Could not generate an explanation for that section. Try again.' }, { status: 502 });
    }
  }

  try {
    const { object } = await generateObject({ model, schema: notesSchema, system: NOTES_SYSTEM_PROMPT, prompt: chunkText });
    const notesBullets = object.bullets
      .map(b => ({ text: b.text.trim(), chunkRefs: clampChunkRefs(b.chunkRefs, chunks.length) }))
      .filter(b => b.text.length > 0);
    return Response.json({ heading: object.heading.trim(), bullets: notesBullets, chunkCount: chunks.length, truncated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Could not generate notes from that source. Try again.' }, { status: 502 });
  }
}

import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText } from 'ai';

export const maxDuration = 30;

const NOTES_SYSTEM_PROMPT = 'You write brief, simple explanatory notes for a single learning concept, given its name and a short description. Explain it in plain language for someone encountering it for the first time: 2-4 short sentences, or a few concise bullet points. Do not repeat the concept name as a heading and do not just restate the description verbatim.';

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  const { name, description } = body as { name?: unknown; description?: unknown };
  if (typeof name !== 'string' || !name.trim()) return Response.json({ error: 'name must be a non-empty string.' }, { status: 400 });
  if (description !== undefined && description !== null && typeof description !== 'string') return Response.json({ error: 'description must be a string.' }, { status: 400 });

  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'AI_API_KEY is not configured.' }, { status: 503 });

  const provider = createOpenAICompatible({ name: 'tractus-provider', apiKey: key, baseURL: process.env.AI_BASE_URL || 'https://api.openai.com/v1' });
  const prompt = description ? `${name}\n\n${description}` : name;

  try {
    const { text } = await generateText({
      model: provider(process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'),
      system: NOTES_SYSTEM_PROMPT,
      prompt,
    });
    return Response.json({ notes: text }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Could not generate notes for that concept. Try again.' }, { status: 502 });
  }
}
